import React from "react";
import Picture from "../assets/Picture.png"
import BgImage from "../assets/BgImage.png"


const Hero = () => {
    return (
        <div id="hero" className="flex flex-col items-center gap-6 py-20 px-4 sm:px-12 
        lg:px-24 xl:px-40 text-center w-full overflow -hidden text-gray-700 
        dark:text-white">

            <h1 className="text-4xl sm:text-5xl md:text6x1 xl:text-[84px] font-medium
            xl:leading-[95px] max-w-5xl">Prepare for opportunities <span className="bg-gradient-to-r from-[#5044E5] to-[#818CF8] bg-clip-text text-transparent">
                    Prove
                </span>{" "}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
                    your
                </span>{" "}
                <span className="bg-gradient-to-r from-[#5044E5] to-[#D8CEFA] bg-clip-text text-transparent">
                    potential
                </span></h1>

                <p className="text-sm sm:text-lg font-medium text-gray-500 dark:text-white/
                75 max-w-4/5 sm:max-w-lg pb-3">Practice technical interviews, sharpen your
                 skills, and connect with companies <br/>through real-world coding challenges</p>

                 <div>
                    <img src={Picture} alt="" className="w-full max-w-6xl 
                    [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"/>

                    <img src={BgImage} alt="" className="absolute -top-0 -right-40 -z-1 dark:hidden"/>
                 </div>

        </div>
    )
}

export default Hero;
