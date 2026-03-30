export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-white py-8 mt-16">
      <div className="container mx-auto px-4 text-center">
        <p className="text-sm font-medium text-primary mb-2">
          A2Z Millwork Design LLC · AWI Gold Partner · Austin TX & Windsor ON
        </p>
        <p className="text-xs text-muted-foreground space-x-4">
          <a href="mailto:info@a2zmillwork.com" className="hover:text-secondary transition-colors">info@a2zmillwork.com</a>
          <span>·</span>
          <a href="tel:+17163092180" className="hover:text-secondary transition-colors">+1 (716) 309-2180</a>
          <span>·</span>
          <a href="https://www.a2zmillwork.com" target="_blank" rel="noreferrer" className="hover:text-secondary transition-colors">www.a2zmillwork.com</a>
        </p>
      </div>
    </footer>
  );
}
