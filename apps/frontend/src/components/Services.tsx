import { BookOpen, CodeXml, Handshake } from "lucide-react";
import BgImage2 from "../assets/BgImage.png";
import Title from "../components/Title";
import ServiceCard from "../components/ServiceCard";
import { motion } from "motion/react";

const Services = () => {
  const servicesData = [
    {
      title: "Prepare",
      description: "Pick a track and get a clear path: what to review, in which order, and how long it takes.",
      icon: BookOpen,
    },
    {
      title: "Practice",
      description: "Solve labs in a real editor. Tests run against your code and explain every failure.",
      icon: CodeXml,
    },
    {
      title: "Connect",
      description: "Share your solved labs as proof of work and talk to companies reading the same results.",
      icon: Handshake,
    },
  ];
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={{ visible: { transition: { staggerChildren: 0.3 } } }}
      id="services" className="relative flex flex-col items-center gap-7 px-4
        sm:px-12 lg:px-24 xl:px-40 pt-30 text-gray-700 dark:text-white">

      <img src={BgImage2} alt="" className="absolute -top-110 -left-70 -z-1 dark:hidden" />

      <Title inheritAnimation title="How it works" desc="Three steps, one signal: the work itself" />

      <motion.div variants={{ visible: { transition: { staggerChildren: 0.12 } } }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {servicesData.map((service, index) => (
          <ServiceCard key={index} service={service} />
        ))}
      </motion.div>
    </motion.div>
  );
};

export default Services;