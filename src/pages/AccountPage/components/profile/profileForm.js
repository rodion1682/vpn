export const profileFormProps = {
  busy: Boolean,
  save: { type: Function, required: true },
  feedback: String,
  fields: { type: Array, default: () => [] },
}

export function fieldErrorAttributes(invalid, feedbackId) {
  return {
    'aria-invalid': invalid,
    'aria-describedby': invalid ? feedbackId : undefined,
  }
}
