export const newPasswordPattern = String.raw`^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])\S{8,64}$`

export function fieldIssue(field) {
  if (!field.willValidate) return ''

  const { validity, value, type, required, maxLength, minLength } = field

  if (
    validity.valueMissing ||
    (required &&
      ['text', 'search', 'email', 'tel', 'url', 'textarea'].includes(type) &&
      !value.trim())
  )
    return 'required'
  if (validity.typeMismatch && type === 'email') return 'email'
  if (validity.rangeUnderflow || validity.rangeOverflow) return 'range'
  if (validity.tooLong || (maxLength >= 0 && value.length > maxLength))
    return 'long'
  if (
    validity.tooShort ||
    (minLength >= 0 && value && value.length < minLength)
  )
    return 'short'
  if (!validity.valid) return 'format'

  return ''
}

export function fieldIssueMessage(t, issue, field) {
  if (issue === 'long')
    return t('field_validation_long', { count: field.maxLength })
  if (issue === 'short')
    return t('field_validation_short', { count: field.minLength })
  return issue ? t('field_validation_' + issue) : ''
}
