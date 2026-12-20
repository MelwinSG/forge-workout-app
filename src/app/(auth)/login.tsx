import AuthForm from "../../components/AuthForm";
import { supabase } from "../../lib/supabase";

export default function Login() {
  return (
    <AuthForm
      title="Welcome back"
      buttonLabel="Log in"
      footerText="New here?"
      footerLinkLabel="Create an account"
      footerHref="/register"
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
    />
  );
}