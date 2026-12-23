import AuthForm from "../../components/AuthForm";
import { supabase } from "../../lib/supabase";

export default function Login() {
  return (
    <AuthForm
    topSpacing={124}
      title="Welcome back"
      buttonLabel="Log in"
      footerText="New here?"
      footerLinkLabel="Create an account"
      footerHref="/register"
      showForgotPassword={true}
      onSubmit={async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          return { error: error.message };
        }

        return null;
      }}
      onResendVerification={async (email) => {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email,
        });

        if (error) {
          return { error: error.message };
        }

        return {
          success: "Verification email sent! Please check your inbox.",
        };
      }}
    />
  );
}