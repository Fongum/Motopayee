import LegalDocument, { legalMetadata } from '../(components)/LegalDocument';

export const generateMetadata = () => legalMetadata('privacy');

export default function Page() {
  return <LegalDocument name="privacy" />;
}
