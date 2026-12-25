import { notFound } from 'next/navigation'

// Keep malformed deep links inside the Plugins metadata boundary.
export default function UnknownPluginPath() {
  notFound()
}
