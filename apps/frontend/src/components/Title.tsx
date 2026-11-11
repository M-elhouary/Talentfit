import { motion } from "motion/react";

type TitleProps = {
    title: string;
    desc: string;
    inheritAnimation?: boolean;
};

const Title = ({ title, desc, inheritAnimation = false }: TitleProps) => {
    return (
        <motion.div
            className="flex flex-col items-center gap-7 w-full"
            initial={inheritAnimation ? undefined : "hidden"}
            whileInView={inheritAnimation ? undefined : "visible"}
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
        >
            <motion.h2
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.45 }}
                className="text-3xl sm:text-5xl font-medium">{title}</motion.h2>
            <motion.p
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.45 }}
                className="max-w-lg text-center text-gray-500
            dark:text-white/75 mb-6">{desc}</motion.p>
        </motion.div>
    )
};

export default Title;