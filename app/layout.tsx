import { enrollment } from "../lib/access";
import { EnrollmentProvider } from "./enrollment";
import "./globals.css";
import Shell from "./shell";
export const metadata = {
  title: {
    default: "Learnora | Learn. Build. Grow.",
    template: "%s | Learnora",
  },
  description:
    "Learn web development through interactive lessons and practical exercises.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <EnrollmentProvider value={await enrollment()}>
          <Shell>{children}</Shell>
        </EnrollmentProvider>
      </body>
    </html>
  );
}
