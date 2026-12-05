import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

// Cursor's preview browser stamps data-cursor-ref onto the DOM before React
// hydrates. That attribute is not in the React tree, so development shows a
// false hydration error. Block it until the page has loaded.
const stripPreviewRefs = `(function(){
  var blocked=true;
  var orig=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(name,value){
    if(blocked&&name==="data-cursor-ref")return;
    return orig.call(this,name,value);
  };
  function strip(root){
    if(!root||!root.querySelectorAll)return;
    var nodes=root.querySelectorAll("[data-cursor-ref]");
    for(var i=0;i<nodes.length;i++)nodes[i].removeAttribute("data-cursor-ref");
  }
  function clean(el){
    if(!el||el.nodeType!==1)return;
    if(el.hasAttribute&&el.hasAttribute("data-cursor-ref"))el.removeAttribute("data-cursor-ref");
    strip(el);
  }
  strip(document);
  var obs=new MutationObserver(function(records){
    for(var i=0;i<records.length;i++){
      var rec=records[i];
      if(rec.type==="attributes")clean(rec.target);
      var added=rec.addedNodes;
      for(var j=0;j<added.length;j++)clean(added[j]);
    }
  });
  obs.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["data-cursor-ref"]});
  function stop(){blocked=false;obs.disconnect();Element.prototype.setAttribute=orig;}
  window.addEventListener("load",function(){setTimeout(stop,500);});
})();`;

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-next",
});

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display-next",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif-next",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-next",
});

export const metadata: Metadata = {
  title: {
    default: "Digital Heroes — Web-to-print, six divisions",
    template: "%s",
  },
  description:
    "Configure, design, proof and order labels, race numbers, MTB boards, stamps, trophies and laser-cut work.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${serif.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {process.env.NODE_ENV === "development" ? (
          <script dangerouslySetInnerHTML={{ __html: stripPreviewRefs }} />
        ) : null}
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
