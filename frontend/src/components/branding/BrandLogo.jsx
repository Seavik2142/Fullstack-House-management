import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

const sizeMap = {
  sidebar: {
    shell: "h-36 w-36",
    image: "h-28 w-28"
  },
  topbar: {
    shell: "h-20 w-20",
    image: "h-14 w-14"
  },
  hero: {
    shell: "h-32 w-32",
    image: "h-24 w-24"
  },
  auth: {
    shell: "h-24 w-24",
    image: "h-18 w-18"
  }
};

export default function BrandLogo({
  src = "/uploads/logos/Logo.png",
  size = "topbar",
  className = "",
  shellClassName = "",
  imageClassName = ""
}) {
  const { language } = useLanguage();
  const preset = sizeMap[size] || sizeMap.topbar;

  return (
    <div className={`relative inline-flex ${className}`}>
      <div className={`relative flex items-center justify-center ${preset.shell} ${shellClassName}`}>
        <img
          src={src}
          alt={t(language, { en: "Business logo", km: "ឡូហ្គោអាជីវកម្ម" })}
          className={`object-contain ${preset.image} ${imageClassName}`}
          onError={(event) => {
            event.currentTarget.src = "/uploads/logos/Logo.png";
          }}
        />
      </div>
    </div>
  );
}
