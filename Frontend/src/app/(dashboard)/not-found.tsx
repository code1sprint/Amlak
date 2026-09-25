import { AppErrorPage } from "@/components/error";

/** `notFound()` inside CRM routes — same scene, inset in the shell. */
export default function DashboardNotFound() {
  return <AppErrorPage kind="not-found" layout="inset" />;
}
