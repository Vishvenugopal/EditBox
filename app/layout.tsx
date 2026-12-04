import type {Metadata} from 'next';
export const metadata:Metadata={title:'EditBox',description:'A paired photo editor and touch controller.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"/><meta name="apple-mobile-web-app-capable" content="yes"/><link rel="icon" href="data:,"/><link rel="stylesheet" href="/studio.css"/></head><body>{children}</body></html>}

