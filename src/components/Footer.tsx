const Footer = () => {
  return (
    <footer className="border-t border-neutral-200">
      <p className="mx-auto max-w-7xl px-4 py-8 text-sm text-neutral-600 sm:px-6">
        © {new Date().getFullYear()} Shadda Yie
      </p>
    </footer>
  );
};

export default Footer;
