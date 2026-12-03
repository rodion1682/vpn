export const apiFeatures = {
  invoices: import.meta.env.VITE_API_INVOICES === 'true',
  depositHistory: import.meta.env.VITE_API_DEPOSIT_HISTORY === 'true',
  promoCodes: import.meta.env.VITE_API_PROMOCODES === 'true',
}
