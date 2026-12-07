import { canBeRemote, formatsCompatible, proximity } from '@/domain/location';
import { applyEvent, neutralPreferences, type PreferenceModel } from '@/domain/preferences';
import { harmonicMean, MATCH_THRESHOLD } from '@/domain/recommend';
import { bayesianScore, summarizeReputation } from '@/domain/reputation';

import { byId, englishRequest, exclusion, NOW, profile, run, seed } from './helpers';

describe('golden path: conversational English ⇄ beginner piano', () => {
  const r = run();

  it('classifies Emily as a direct reciprocal match and ranks her first', () => {
    const emily = byId(r, 'emily')!;
    expect(emily.classification).toBe('direct');
    expect(emily.rank).toBe(1);
    expect(emily.reverse).toMatchObject({ kind: 'confirmed', basis: 'explicit_offer' });
    expect(emily.reciprocal).toBeCloseTo(harmonicMean(emily.forward, (emily.reverse as { score: number }).score), 3);
  });

  it('classifies Alex as an alternative match via Jordan’s Python profile skill', () => {
    const alex = byId(r, 'alex')!;
    expect(alex.classification).toBe('alternative');
    expect(alex.reverse).toMatchObject({ kind: 'confirmed', basis: 'profile_skill' });
    expect(alex.suggestedAlternativeOffers[0]?.label).toBe('Python programming');
    expect(alex.explanations[0]).toBe('Alex needs Python help, which is listed on your profile.');
  });

  it('classifies Sarah as partial (interest in photography, an ask-first skill)', () => {
    const sarah = byId(r, 'sarah')!;
    expect(sarah.classification).toBe('partial');
    expect(sarah.reverse).toMatchObject({ kind: 'inferred', basis: 'interest' });
    const rev = sarah.evidence.find((e) => e.direction === 'reverse')!;
    expect(rev.tentative).toBe(true);
    expect(rev.willingness).toBe('ask_first');
    expect(sarah.explanations.join(' ')).toMatch(/interested in photography/);
    expect(sarah.explanations.join(' ')).toMatch(/ask me first/);
  });

  it('classifies Daniel as exploratory with unknown (not zero) reverse demand', () => {
    const daniel = byId(r, 'daniel')!;
    expect(daniel.classification).toBe('exploratory');
    expect(daniel.reverse).toEqual({ kind: 'unknown' });
    expect(daniel.reciprocal).toBeNull();
    expect(daniel.explanations[0]).toMatch(/open to discussing other offers/);
  });

  it('orders classifications direct → alternative → partial → exploratory', () => {
    const order = r.results.map((x) => x.classification);
    const tiers = ['direct', 'alternative', 'partial', 'exploratory'];
    const idx = order.map((c) => tiers.indexOf(c));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('filters irrelevant candidates with specific reasons', () => {
    expect(exclusion(r, 'lucia')?.reason).toBe('cannot_meet_need'); // Spanish, not English
    expect(exclusion(r, 'hana')?.reason).toBe('cannot_meet_need'); // essay proofreading
    expect(exclusion(r, 'marcus')?.reason).toBe('cannot_meet_need'); // moves pianos
    expect(exclusion(r, 'ethan')?.reason).toBe('skill_unavailable');
    expect(exclusion(r, 'ben')?.reason).toBe('no_reciprocal_opportunity');
    expect(exclusion(r, 'jordan')?.reason).toBe('self');
    expect(r.results.map((x) => x.candidateId).sort()).toEqual(['alex', 'daniel', 'emily', 'grace', 'sarah']);
  });
});

describe('eligibility and evidence rules', () => {
  it('a high rating does not compensate for an irrelevant offer (Marcus, 4.9★)', () => {
    const r = run();
    expect(byId(r, 'marcus')).toBeUndefined();
    expect(exclusion(r, 'marcus')!.bestForward ?? 0).toBeLessThan(MATCH_THRESHOLD);
  });

  it('a perfect reverse match does not rescue a failed forward match (Lucía wants piano)', () => {
    expect(byId(run(), 'lucia')).toBeUndefined();
  });

  it('forward-only matches without opt-in to alternatives are excluded', () => {
    const r = run();
    expect(exclusion(r, 'ben')?.detail).toMatch(/not open to alternatives/);
  });

  it('distinguishes confirmed-incompatible from unknown reverse demand for exploratory matches', () => {
    const extra = profile({ id: 'kai', firstName: 'Kai', openToAlternatives: true, skills: [] });
    const r = run(englishRequest(), {
      extraProfiles: [extra],
      extraRequests: [
        { id: 'req_kai', ownerId: 'kai', need: 'Help moving a couch', offers: ['English conversation practice'], format: 'either', openToAlternatives: true, status: 'active', createdAt: NOW, updatedAt: NOW },
      ],
    });
    const kai = byId(r, 'kai')!;
    expect(kai.classification).toBe('exploratory');
    expect(kai.reverse).toEqual({ kind: 'incompatible' });
    expect(byId(r, 'daniel')!.reverse).toEqual({ kind: 'unknown' });
  });

  it('exploratory matches require explicit openness to alternatives', () => {
    const data = seed();
    data.profiles.daniel = { ...data.profiles.daniel!, openToAlternatives: false };
    const r = run(englishRequest(), { data });
    expect(byId(r, 'daniel')).toBeUndefined();
    expect(exclusion(r, 'daniel')?.reason).toBe('no_reciprocal_opportunity');
  });

  it('never suggests an unavailable skill as an alternative offer', () => {
    const data = seed();
    data.profiles.jordan = {
      ...data.profiles.jordan!,
      skills: data.profiles.jordan!.skills.map((s) => (s.label === 'Python programming' ? { ...s, willingness: 'unavailable' as const } : s)),
    };
    const r = run(englishRequest(), { data });
    const alex = byId(r, 'alex');
    expect(alex?.classification).not.toBe('alternative');
    expect(r.results.flatMap((x) => x.suggestedAlternativeOffers).map((o) => o.label)).not.toContain('Python programming');
  });

  it('does not use profile skills as alternatives when the request is not open to them', () => {
    const r = run(englishRequest({ openToAlternatives: false }));
    expect(byId(r, 'alex')?.classification).not.toBe('alternative');
    expect(byId(r, 'emily')?.classification).toBe('direct');
  });

  it('ask-first skills count as tentative evidence and are labelled', () => {
    const asker = profile({
      id: 'rin',
      firstName: 'Rin',
      openToAlternatives: true,
      skills: [{ id: 's', kind: 'skill', label: 'English conversation', willingness: 'ask_first' }],
    });
    const r = run(englishRequest(), { extraProfiles: [asker] });
    const rin = byId(r, 'rin')!;
    const fwd = rin.evidence.find((e) => e.direction === 'forward')!;
    expect(fwd.tentative).toBe(true);
    expect(rin.forward).toBeLessThan(byId(r, 'daniel')!.forward);
    expect(rin.explanations.join(' ')).toMatch(/ask me first/);
  });

  it('candidates with no active request must opt in to profile invitations', () => {
    const data = seed();
    data.profiles.sarah = { ...data.profiles.sarah!, discoverable: false };
    const r = run(englishRequest(), { data });
    expect(exclusion(r, 'sarah')?.reason).toBe('not_discoverable');
  });

  it('considers every explicit offer on a request (multiple offers)', () => {
    const r1 = run(englishRequest({ need: 'Product photos for my shop', offers: ['Piano lessons'] }));
    const r2 = run(englishRequest({ need: 'Product photos for my shop', offers: ['Piano lessons', 'Arabic lessons'] }));
    expect(r1.results.length + r1.excluded.length).toBe(r2.results.length + r2.excluded.length);
    // Explicit offers are matched before profile skills: nobody needs Arabic here, so ranks are stable.
    expect(r2.results.map((x) => x.candidateId)).toEqual(r1.results.map((x) => x.candidateId));
  });

  it('a second explicit offer can create a direct match', () => {
    const r = run(englishRequest({ offers: ['Rides to Meijer', 'Help with Python'] , openToAlternatives: false }));
    expect(byId(r, 'alex')?.classification).toBe('direct');
  });

  it('excludes blocked and dismissed candidates', () => {
    const r = run(englishRequest(), { blocked: ['emily'], dismissed: ['alex'] });
    expect(exclusion(r, 'emily')?.reason).toBe('blocked');
    expect(exclusion(r, 'alex')?.reason).toBe('dismissed');
  });
});

describe('scoring', () => {
  it('harmonic mean penalizes imbalance and handles zero', () => {
    expect(harmonicMean(0, 0)).toBe(0);
    expect(harmonicMean(1, 1)).toBe(1);
    expect(harmonicMean(0.9, 0.1)).toBeCloseTo(0.18, 2);
    expect(harmonicMean(0.9, 0.1)).toBeLessThan((0.9 + 0.1) / 2);
  });

  it('keeps every factor normalized to 0–1', () => {
    for (const rec of run().results) {
      for (const v of [rec.forward, rec.core, rec.score, ...Object.values(rec.secondary)]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('new members get a neutral reputation, not a low one', () => {
    const data = seed();
    const grace = summarizeReputation(data.profiles.grace!, []);
    expect(grace.isNew).toBe(true);
    expect(grace.ratingAverage).toBeNull();
    expect(grace.adjusted).toBeCloseTo(4.0);
    expect(bayesianScore(5, 1)).toBeLessThan(5); // one 5★ review is shrunk toward the prior
    expect(byId(run(), 'grace')!.explanations.join(' ')).toMatch(/new member/);
  });
});

describe('location', () => {
  it('scores approximate proximity from area relationships', () => {
    expect(proximity('north', 'north', { remotePossible: false })).toMatchObject({ score: 1, label: 'Same area' });
    expect(proximity('north', 'central', { remotePossible: false }).label).toBe('Nearby');
    expect(proximity('north', 'south', { remotePossible: false }).label).toBe('A short trip away');
    expect(proximity('north', 'ypsilanti', { remotePossible: true }).label).toBe('Remote available');
  });

  it('handles remote compatibility', () => {
    expect(formatsCompatible('remote', 'in_person')).toBe(false);
    expect(formatsCompatible('either', 'remote')).toBe(true);
    expect(canBeRemote('either', 'remote')).toBe(true);
    expect(canBeRemote('in_person', 'either')).toBe(false);
  });

  it('excludes candidates whose format cannot work, and keeps remote ones when allowed', () => {
    const inPerson = run(englishRequest({ format: 'in_person' }));
    expect(exclusion(inPerson, 'grace')?.reason).toBe('format_incompatible');
    const remote = run(englishRequest({ format: 'either' }));
    expect(byId(remote, 'grace')?.proximityLabel).toBe('Remote available');
  });
});

describe('explanations reflect evidence', () => {
  it('never claims a direct match unless reverse evidence is an explicit offer', () => {
    for (const rec of run().results) {
      const saysBoth = rec.explanations.some((e) => e.startsWith('You both offer'));
      expect(saysBoth).toBe(rec.classification === 'direct');
      if (rec.reverse.kind === 'unknown') expect(rec.explanations.join(' ')).toMatch(/don't know yet/);
    }
  });

  it('only mentions shared area when the areas are actually the same', () => {
    const r = run(englishRequest({ format: 'in_person' }));
    for (const rec of r.results) {
      const mentions = rec.explanations.some((e) => e.includes('both located around'));
      expect(mentions).toBe(rec.proximityLabel === 'Same area');
    }
  });

  it('mentions personalization only when it actually raised the score', () => {
    const neutral = run();
    expect(neutral.results.every((r) => !r.explanations.join(' ').includes('Ranked a little higher'))).toBe(true);
  });
});

describe('personalization changes rankings legitimately', () => {
  function learnProgramming(p: PreferenceModel = neutralPreferences()) {
    let m = p;
    for (const type of ['contact', 'proposal_accepted', 'completed', 'review_positive'] as const) {
      m = applyEvent(m, { type, at: NOW, candidateId: 'alex', offerCategory: 'programming', requestCategory: 'language', format: 'in_person', near: true });
    }
    return m;
  }

  it('updates weights within bounds with event-dependent strength', () => {
    const viewOnly = applyEvent(neutralPreferences(), { type: 'view', at: NOW, candidateId: 'x', offerCategory: 'programming' });
    const completed = applyEvent(neutralPreferences(), { type: 'completed', at: NOW, candidateId: 'x', offerCategory: 'programming' });
    expect(completed.offerCategory.programming!).toBeGreaterThan(viewOnly.offerCategory.programming!);
    const m = learnProgramming(learnProgramming(learnProgramming()));
    expect(m.offerCategory.programming!).toBeLessThanOrEqual(1);
    const dismissed = applyEvent(neutralPreferences(), { type: 'dismiss', at: NOW, candidateId: 'x', offerCategory: 'music' });
    expect(dismissed.offerCategory.music!).toBeLessThan(0);
    expect(dismissed.offerCategory.music!).toBeGreaterThanOrEqual(-1);
  });

  it('starts neutral', () => {
    const p = neutralPreferences();
    expect(p.offerCategory).toEqual({});
    expect(p.closeness).toBe(0);
  });
});
