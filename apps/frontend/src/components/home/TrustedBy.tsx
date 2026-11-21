import React from "react";
import Logo from "../../assets/Logo.png";
import { motion } from "motion/react";

const TrustedBy = () => {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
            viewport={{ once: true, amount: 0.2 }}

            className="flex flex-col items-center px-4 sm:px-12 lg:px-24 xl:px-40 gap-3 text-gray-700 dark:text-white/80">
            <motion.h3
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5 }}
                className="font-semibold">Trusted by Leading Companies</motion.h3>
            <motion.div
                className="flex w-full items-center justify-center">
                <motion.img
                variants={{
                    hidden: {opacity:0, y:10},
                    visible: {opacity:1, y:0},
                }}
                transition={{duration: 0.4}}
                src={Logo} alt="" className="w-full max-w-4xl h-auto object-contain dark:drop-shadow-xl" />
            </motion.div>
        </motion.div>
    );
};

export default TrustedBy;