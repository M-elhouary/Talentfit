import "./brand-logo.css";

export default function BrandLogo() {
  return (
    <span className="brand-logo">
      <svg className="brand-logo-symbol" viewBox="0 0 92 114" fill="none" aria-hidden="true">
        <path d="M0 35 68 0v35H23v18h17v39H13C5 92 0 87 0 79V35Z" fill="currentColor" />
        <path d="m49 59 43-24v22L68 70v12l17-9v21l-36 20V59Z" fill="#b8f332" />
      </svg>
      <span className="brand-logo-name">Talent<span>Fit</span></span>
    </span>
  );
}
