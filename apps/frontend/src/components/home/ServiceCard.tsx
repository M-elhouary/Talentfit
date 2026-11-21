import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { motion } from "motion/react";

type PropServices = {
    service: {
        icon: LucideIcon;
        title: string;
        description: string;
    };
};

const ServiceCard = ({ service }: PropServices) => {
    const Icon = service.icon;
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [visible, setVisible] = useState(false);

    return (
        <motion.div
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.45 }}
            className="relative overflow-hidden max-w-lg m-2 sm:m-4 rounded-xl border
        border-gray-200 dark:border-gray-700 shadow-2xl shadow-gray-100
        dark:shadow-white/10" onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)}>

            <div className={`pointer-events-none blur-2xl rounded-full bg-gradient-to-r
            from-blur-500 via-indigo-500 to-purple-500 w-[300px] h-[300px] absolute z-0 
            translation-opacitiy duration-500 mix-blend-lighten ${visible ? 'opacity-70' : 'opacity-0'}`} style={{ top: position.y - 150, left: position.x - 150 }} />

            <div className="flex items-center gap-10 p-8 hover:p-7.5 hover:m-0.5
                transition-all rounded-[10px] bg-white dark:bg-gray-900 z-10 relative">

                <div className="bg-gray-100 dark:bg-gray-700 rounded-full">
                    <Icon className="max-w-24 bg-white 
                        dark:bg-gray-900 rounded-full m-2"/>
                </div>
                <div className="flex-1">
                    <h3 className="font-blod">{service.title}</h3>
                    <p className="text-sm mt-2">{service.description}</p>
                </div>

            </div>
        </motion.div>
    );
}

export default ServiceCard;
