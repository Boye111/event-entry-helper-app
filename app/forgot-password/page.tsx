import { AuthShell } from "@/components/AuthShell";
import { ForgotForm } from "@/components/PasswordForms";

export const metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      intro="Enter your username or the email on your account. We'll email you a link to choose a new password."
      photo="couple-dance.jpg"
      photoAlt="A bride and groom dancing under warm stage lights"
    >
      <ForgotForm />
    </AuthShell>
  );
}
