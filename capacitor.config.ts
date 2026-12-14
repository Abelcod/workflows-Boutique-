import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.abelhailemichael.boutiqueinventory',
  appName: 'Bruktawit Boutique',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_launcher_foreground',
      iconColor: '#C48D70',
    },
  },
};

export default config;
