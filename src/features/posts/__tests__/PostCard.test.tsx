import { fireEvent, render, screen } from '@testing-library/react-native';

import { PostCard } from '../PostCard';

const base = {
  author: { name: 'Sarah Okafor' },
  communityName: 'North Campus Neighbors',
  title: 'Extra banana bread',
  body: 'Made too much this afternoon.',
  timeAgo: '25 min ago',
  area: 'Near Pierpont Commons',
};

describe('PostCard', () => {
  it('shows offer CTA and friendly exchange preferences, never prices', async () => {
    const onPrimary = jest.fn();
    await render(<PostCard {...base} kind="offer" prefs={['gift', 'swap']} onPrimaryAction={onPrimary} />);
    expect(screen.getByText('Offer')).toBeTruthy();
    expect(screen.getByText('Just sharing')).toBeTruthy();
    expect(screen.getByText('Direct swap')).toBeTruthy();
    expect(screen.queryByText(/\$|price/i)).toBeNull();
    fireEvent.press(screen.getByLabelText("I'm interested"));
    expect(onPrimary).toHaveBeenCalledTimes(1);
  });

  it('uses "Offer to help" for requests', async () => {
    await render(<PostCard {...base} kind="request" prefs={['credits']} />);
    expect(screen.getByText('Request')).toBeTruthy();
    expect(screen.getByLabelText('Offer to help')).toBeTruthy();
    expect(screen.getByText('Time credits')).toBeTruthy();
  });
});
