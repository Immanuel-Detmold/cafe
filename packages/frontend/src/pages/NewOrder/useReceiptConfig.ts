import { type AppData, getServerIp } from '@/data/useAppData'
import { useEffect, useState } from 'react'

/**
 * Print-server address (Pi5) and receipt header data from AppData.
 * A key missing from a later AppData keeps its previous value.
 */
export const useReceiptConfig = (appData: AppData) => {
  // Print server
  const [ip, setIp] = useState('')
  const [port, setPort] = useState('')
  // For Receipt
  const [orgName, setOrgName] = useState('')
  const [orgLogo, setOrgLogo] = useState('')
  const [menuLink, setMenuLink] = useState('')

  useEffect(() => {
    const serverIpData = appData?.find((item) => item.key === 'server_ip')
    const serverPortData = appData?.find((item) => item.key === 'server_port')
    const name = appData?.find((item) => item.key === 'organisation_name')
    const logo = appData?.find((item) => item.key === 'organisation_logo')
    const link = appData?.find((item) => item.key === 'menu_link')

    if (serverIpData) setIp(getServerIp(serverIpData.value))
    if (serverPortData) setPort(serverPortData.value)
    if (name) setOrgName(name.value)
    if (logo) setOrgLogo(logo.value)
    if (link) setMenuLink(link.value)
  }, [appData])

  return { ip, port, orgName, orgLogo, menuLink }
}
