import AuthForm from "../../components/AuthForm";
import { supabase } from "../../lib/supabase";
import { Link } from "expo-router";
import { View } from "react-native";

export default function Login() {
  return (
    <View style={{ flex: 1 }}>
      <AuthForm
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
      />

      <Link
        href="/forgot-password"
        style={{
          color: "#208AEF",
          marginTop: 16,
          textAlign: "center",
        }}
      >
        Forgot Password?
      </Link>
    </View>
  );
}