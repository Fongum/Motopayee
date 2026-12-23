import LegalDocument, { legalMetadata } from '../(components)/LegalDocument';

export const generateMetadata = () => legalMetadata('terms');

export default function Page() {
  return <LegalDocument name="terms" />;
}
