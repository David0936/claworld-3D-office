import { OfficeCommandDeck } from "@/components/OfficeCommandDeck";
import { getOfficePresenceSnapshot } from "@/lib/openclaw-office";

export const dynamic = "force-dynamic";

export default function OfficePage() {
  const snapshot = getOfficePresenceSnapshot();

  return <OfficeCommandDeck initialSnapshot={snapshot} />;
}
