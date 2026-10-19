import { AppTopBar } from "./AppMenu";

interface PublicHeaderProps {
  right?: React.ReactNode;
  className?: string;
}

export function PublicHeader({ right }: PublicHeaderProps) {
  return <AppTopBar right={right} />;
}
