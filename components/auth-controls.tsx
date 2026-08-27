import { ClerkLoaded, Show, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function AuthControls() {
  // Statically prerendered pages have no session on the server, so the auth
  // branch must resolve on the client to avoid a hydration mismatch.
  return (
    <ClerkLoaded>
      <Show when="signed-out">
        <Button variant="tertiary" size="md" href="/sign-in">
          Sign in
        </Button>
        <Button variant="primary" size="md" href="/sign-up">
          Sign up
        </Button>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </ClerkLoaded>
  );
}
