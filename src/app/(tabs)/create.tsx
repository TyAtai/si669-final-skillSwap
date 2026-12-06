import { Redirect } from 'expo-router';

/**
 * Placeholder route for the center tab slot. The custom TabBar intercepts the Create button and opens
 * `/post/new` as a modal, so this screen is only reached via deep link — send it to the modal.
 */
export default function CreateTabRedirect() {
  return <Redirect href="/post/new" />;
}
