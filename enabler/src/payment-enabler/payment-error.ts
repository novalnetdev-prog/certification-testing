export async function readProcessorPaymentError(response: Response, fallback: string): Promise<string> {
  try {
    const payload = await response.json();
    const reason = payload?.transactionStatusText;
    return typeof reason === 'string' && reason.trim() ? reason : fallback;
  } catch {
    return fallback;
  }
}
