import Title from "./Title"
import Adam from "../../assets/Adam.png"
import Salah from "../../assets/Salah.png"
import Jamal from "../../assets/Jamal.png"
import Mohamed from "../../assets/Mohamed.png"
import Dryouch from "../../assets/Dryouch.png"

const Teams = () => {
    return (
        <div className="flex flex-col items-center gap-7 px-4 sm:px-12 lg:px-24
        xl:px-40 pt-30 text-gray-800 dark:text-white">
            <Title title="Meet the team" desc="The people behind TalentFit, 
            building a bridge between talent, skills, and opportunities."/>


            <div className="grid grid-cols-5 gap-5">

                {/* Mohamed */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Mohamed} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Mohamed El-Houary</h3>
                        <p className="text-xs opacity-60">Product Owner</p>
                    </div>
                </div>

                {/* Adam */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Adam} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Adam Zahraoui</h3>
                        <p className="text-xs opacity-60">Project Manager</p>
                    </div>
                </div>

                {/* Jamal */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Jamal} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Jamal Ait Chdid</h3>
                        <p className="text-xs opacity-60">Technical Lead / Architect</p>
                    </div>
                </div>

                {/* Salah */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Salah} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Salah Eddine Hrimeche</h3>
                        <p className="text-xs opacity-60">Developer</p>
                    </div>
                </div>

                {/* Dryouch */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Dryouch} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Mohamed Dryouch</h3>
                        <p className="text-xs opacity-60">Developer</p>
                    </div>
                </div>

            </div>

        </div>
    )
}

export default Teams;