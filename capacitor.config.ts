import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.petaldays.app',
  appName: 'Petal Days',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    backgroundColor: '#FBE3E4'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: '#FBE3E4',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false
    }
  }
};

export default config;
