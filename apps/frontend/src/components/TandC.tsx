type PropsTandC = {
  label: string;
  title: string;
  description: string;
  features: string[];
  buttonText: string;
  href: string;
};

const TandC = ({
  label,
  title,
  description,
  features,
  buttonText,
  href,
}: PropsTandC) => {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-gray-200 bg-white p-6 sm:p-10 dark:border-gray-700 dark:bg-gray-900">

      <p className="text-sm font-semibold text-blue-600">
        {label}
      </p>

      <h2 className="mt-4 text-3xl font-bold text-gray-900 dark:text-white">
        {title}
      </h2>

      <p className="mt-4 text-gray-500 dark:text-gray-400">
        {description}
      </p>

      <ul className="mt-6 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex gap-3 text-gray-700 dark:text-gray-200">
            <span className="text-blue-600">✓</span>
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
      <a
        href={href}
        className="inline-flex rounded-full border border-gray-200 px-5 py-2 text-sm dark:border-gray-600 dark:text-white"
      >
        {buttonText} →
      </a>

      </div>

    </div>
  );
};

export default TandC;