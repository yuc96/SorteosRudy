import Image from "next/image";

export function BrandHeader({ title }: { title?: string }) {
  return (
    <header className="brand-header">
      <a className="brand-logo-link" href="https://sierranet.ec">
        <Image
          className="brand-logo"
          src="/sierranet-logo-white.png"
          alt="SierraNet"
          width={220}
          height={62}
          priority
        />
      </a>
      {title ? <h1>{title}</h1> : null}
      <p className="brand-domain">
        <a href="https://sierranet.ec">sierranet.ec</a>
      </p>
    </header>
  );
}
