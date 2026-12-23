// src/api/transactionPin/transactionPinApi.js
// Shared helper for every API call that needs the transaction PIN.
// Reads the server's real message (for example "Incorrect PIN. 3 attempt(s) left.")
// so TransactionPinModal can show it, instead of a generic "Failed to ...".

export const readJsonOrThrow = async (res, fallbackMessage = 'Request failed') => {
  let body = null;
  try {
    body = await res.json();
  } catch {
    // response had no JSON body
  }
  if (!res.ok) {
    const err = new Error(body?.message || fallbackMessage);
    err.status = res.status;
    throw err;
  }
  return body;
};