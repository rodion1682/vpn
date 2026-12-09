export function profileName(user) {
  return (
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.name
  )
}
