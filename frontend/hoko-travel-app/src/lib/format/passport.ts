export function maskPassport(passportNo: string | null | undefined): string {
  if (!passportNo) {
    return '—';
  }
  if (passportNo.length <= 4) {
    return '••••';
  }
  return `${'•'.repeat(passportNo.length - 4)}${passportNo.slice(-4)}`;
}
