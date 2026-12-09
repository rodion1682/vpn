import { storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import { useAccountStore } from '@/stores/accountOverview'
import { sessionToken } from '@/storage/apiSession'
import {
  readTopUpBilling,
  saveTopUpBilling,
  topUpBillingDetails,
} from '@/storage/topUpBilling'

export function useTopUpPayer() {
  const { user } = storeToRefs(useAccountStore())
  const payer = ref({})
  const editedBilling = new Set()

  let owner = null
  let session = null

  watch(user, restoreProfile)

  function openPayer() {
    session = sessionToken()
    owner = null
    payer.value = {}
    editedBilling.clear()
    restoreProfile(user.value)
  }

  function restoreProfile(profile) {
    if (!session || session !== sessionToken() || !profile?.id) return
    if (owner === profile.id) return

    const entered = owner ? {} : payer.value
    if (owner) editedBilling.clear()
    const [first, ...last] = (profile.name || '').trim().split(/\s+/)
    owner = profile.id
    payer.value = {
      ...readTopUpBilling(owner),
      first_name: profile.first_name ?? first,
      last_name: profile.last_name ?? last.join(' '),
      ...entered,
    }
    rememberBilling()
  }

  function rememberBilling() {
    if (
      !editedBilling.size ||
      !owner ||
      owner !== user.value?.id ||
      session !== sessionToken()
    )
      return

    const billing = readTopUpBilling(owner)
    for (const field of editedBilling) billing[field] = payer.value[field]
    saveTopUpBilling(owner, billing)
    editedBilling.clear()
  }

  function editPayer(field, value) {
    payer.value[field] = value
    if (field === 'first_name' || field === 'last_name') return

    editedBilling.add(field)
    rememberBilling()
  }

  function closePayer() {
    rememberBilling()
    session = null
    owner = null
    payer.value = {}
    editedBilling.clear()
  }

  function payerDetails() {
    const details = topUpBillingDetails(payer.value)
    return {
      ...details,
      country: details.country.toUpperCase(),
      first_name: String(payer.value.first_name ?? '').trim(),
      last_name: String(payer.value.last_name ?? '').trim(),
    }
  }

  return {
    payer,
    openPayer,
    closePayer,
    editPayer,
    rememberBilling,
    payerDetails,
  }
}
