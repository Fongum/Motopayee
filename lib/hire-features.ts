import { statusLabel } from './status-label';

/**
 * The equipment an owner can tick. The French text is what the database holds
 * for existing rentals, so it stays the stored value; only the label changes
 * with the reader's language.
 */
const KEY_BY_VALUE: Record<string, string> = {
  'Climatisation': 'air_conditioning',
  'GPS': 'gps',
  'Bluetooth': 'bluetooth',
  'Caméra de recul': 'reversing_camera',
  'Toit ouvrant': 'sunroof',
  'Sièges cuir': 'leather_seats',
  '4x4': 'four_wheel_drive',
  'Régulateur de vitesse': 'cruise_control',
  'Capteurs de stationnement': 'parking_sensors',
  'Lecteur USB': 'usb',
  'Porte-bagages': 'roof_rack',
  'Dashcam': 'dashcam',
};

export const HIRE_FEATURES = Object.keys(KEY_BY_VALUE);

export function featureLabel(t: Parameters<typeof statusLabel>[0], value: string): string {
  const key = KEY_BY_VALUE[value];
  return key ? statusLabel(t, 'feature', key) : value;
}
