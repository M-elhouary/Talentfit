import React from "react";
import Logo from "../assets/Logo.png";

const TrustedBy = () => {
    return (
        <div className="flex flex-col items-center px-4 sm:px-12 lg:px-24 xl:px-40 gap-3 text-gray-700 dark:text-white/80">
            <h3 className="font-semibold">Trusted by Leading Companies</h3>
            <div className="flex w-full items-center justify-center">
                <img src={Logo} alt="" className="w-full max-w-4xl h-auto object-contain dark:drop-shadow-xl"/>
            </div>
        </div>
    );
};

export default TrustedBy;