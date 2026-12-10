import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithCredential,
  signOut,
  GoogleAuthProvider,
} from '@react-native-firebase/auth';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';

// Paste your Web client ID from Firebase Console -> Authentication -> Google -> Web SDK configuration
const WEB_CLIENT_ID =
  '1023089130964-u98j6f3nq72ajrrbplbepn5h4s032i7c.apps.googleusercontent.com';

GoogleSignin.configure({
  webClientId: WEB_CLIENT_ID,
});

const auth = getAuth();

export default function LoginScreen({ isRegisteringRef }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Validation', 'Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        if (isRegisteringRef) isRegisteringRef.current = true;
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        await signOut(auth);
        if (isRegisteringRef) isRegisteringRef.current = false;
        setPassword('');
        setIsRegister(false);
        Alert.alert('Success', 'Account created! Please sign in.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (error) {
      if (isRegisteringRef) isRegisteringRef.current = false;
      Alert.alert('Auth Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Reset Password', 'Please enter your email address first.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert('Email Sent', 'Check your inbox to reset your password.');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response?.data?.idToken || response?.idToken;

      if (!idToken) {
        Alert.alert(
          'Error',
          'Missing idToken. Please check WEB_CLIENT_ID in LoginScreen.js.',
        );
        return;
      }

      const googleCredential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, googleCredential);
    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Error', 'Google Play Services is not available.');
      } else {
        Alert.alert(
          'Google Sign-In Failed',
          `${error.message} (Code: ${error.code || 'N/A'})`,
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Welcome</Text>
      <Text style={styles.subtitle}>Taking-Note</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#888"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#888"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {!isRegister && (
        <Pressable onPress={handleForgotPassword} style={styles.forgotWrap}>
          <Text style={styles.forgotText}>Forgot Password ?</Text>
        </Pressable>
      )}

      <Pressable
        onPress={handleEmailAuth}
        disabled={loading}
        style={styles.signInBtn}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.signInText}>
            {isRegister ? 'Register' : 'Sign in'}
          </Text>
        )}
      </Pressable>

      <Pressable
        onPress={() => setIsRegister(!isRegister)}
        style={styles.switchBtn}>
        <Text style={styles.switchText}>
          {isRegister
            ? 'Already have an account? Sign in'
            : "Don't have an account? Register"}
        </Text>
      </Pressable>

      <Text style={styles.orText}>Or Sign in With</Text>

      <Pressable
        onPress={handleGoogleSignIn}
        disabled={loading}
        style={styles.googleBtn}>
        <Text style={styles.googleG}>G</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    color: '#222',
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    color: '#666',
    marginTop: 4,
    marginBottom: 32,
  },
  input: {
    backgroundColor: '#F2F2F2',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 14,
    fontSize: 14,
    color: '#111',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  signInBtn: {
    backgroundColor: '#F394EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  signInText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  switchBtn: {
    marginTop: 14,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 13,
    color: '#555',
  },
  orText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 13,
    marginVertical: 22,
  },
  googleBtn: {
    alignSelf: 'center',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  googleG: {
    fontSize: 22,
    fontWeight: '700',
    color: '#DB4437',
  },
});
