import "./globals.css";

export const metadata = {
  title: "MPG SETUP",
  description: "MPG Suspension Setup App",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body style={{ background: "#0f0f0f", color: "#facc15", margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
