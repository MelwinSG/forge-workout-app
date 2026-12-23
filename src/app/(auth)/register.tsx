
import AuthForm from "../../components/AuthForm";
import { supabase } from "../../lib/supabase";

export default function Register() {
  return (
    <AuthForm
      topSpacing={124}
      title="Create your account"
      buttonLabel="Register"
      footerText="Already have an account?"
      footerLinkLabel="Log in"
      footerHref="/login"
      onSubmit={async (email, password) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          return { error: error.message };
        }

        if (data.user?.identities?.length === 0) {
          return {
            error: "This email is already registered. Please log in.",
          };
        }

        if (!data.session) {
          return {
            success:
              "Account created! Check your email to confirm your account, then log in.",
          };
        }

        return null;
      }}
    />
  );
}
