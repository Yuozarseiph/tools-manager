import "@/app/globals.css";

export const metadata = { robots: { index: false, follow: true } };

const INIT_SCRIPT = `try{var r=document.documentElement;var t=localStorage.getItem('app-theme');var d=['royal-blue-dark','royal-blue-oled','ruby-red-dark','emerald-green-dark','classic-dark','secret-purple'].includes(t);r.classList.toggle('dark',d);if(t&&t.endsWith('-oled'))r.classList.add('oled');r.style.colorScheme=d?'dark':'light';var q=new URLSearchParams(location.search).get('lang');var s=localStorage.getItem('qodeforge_locale')||localStorage.getItem('tm_locale');var l=(q==='en'||q==='fa')?q:((s==='en'||s==='fa')?s:'fa');r.lang=l;r.dir=l==='en'?'ltr':'rtl'}catch{}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          id="qodeforge-legacy-init"
          dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }}
        />
      </head>
      <body className="antialiased font-sans">{children}</body>
    </html>
  );
}
