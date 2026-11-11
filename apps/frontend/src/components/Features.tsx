import TandC from "./TandC"
import { motion } from "motion/react";

type FeaturesProps = {
    flipped: boolean;
    setFlipped: (flipped: boolean) => void;
};

const Features = ({ flipped, setFlipped }: FeaturesProps) => {
    return (
        <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
            id="features" className="scroll-mt-24 px-4 py-16 sm:px-12 lg:px-24 xl:px-40">
            <div className="mx-auto w-full max-w-4xl">
                <motion.div
                    variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.45 }}
                    role="tablist" aria-label="Explore TalentFit" className="mx-auto mb-6 flex w-fit rounded-full border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-900">
                    {["For Talents", "For Companies"].map((label, index) => {
                        const selected = flipped === (index === 1);
                        return (
                            <button
                                key={label}
                                id={`audience-tab-${index}`}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                aria-controls={`audience-panel-${index}`}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => setFlipped(index === 1)}
                                onKeyDown={(event) => {
                                    let next: number;
                                    if (event.key === "ArrowRight" || event.key === "ArrowLeft") next = 1 - index;
                                    else if (event.key === "Home") next = 0;
                                    else if (event.key === "End") next = 1;
                                    else return;
                                    event.preventDefault();
                                    setFlipped(next === 1);
                                    document.getElementById(`audience-tab-${next}`)?.focus();
                                }}
                                className={`rounded-full px-5 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </motion.div>
                <motion.div
                    variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.45 }}
                    className="relative overflow-hidden rounded-3xl">
                    <div
                        className="grid"
                    >
                        <div
                            id="audience-panel-0"
                            role="tabpanel"
                            aria-labelledby="audience-tab-0"
                            aria-hidden={flipped}
                            inert={flipped}
                            className={`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-0 pointer-events-none" : "opacity-100"
                            }`}
                        >
                            <TandC
                                label="FOR TALENTS"
                                title="Show what you can actually do"
                                description="Prepare for interviews, build your skills, and complete company labs in one place. Share your approach through real submissions and follow your progress from practice to company review."
                                features={[
                                    "Prepare with a guided Backend interview path, technical and HR practice, and skill labs",
                                    "Keep your practice feedback and learning progress private",
                                    "Explore published opportunities, required skills, lab instructions, and deadlines",
                                    "Write code in an editor with a terminal, save your work, and resume within the workspace lifetime",
                                    "Submit your solution with short explanations of your approach, difficulties, and improvements",
                                    "Revise your submission before the deadline and track company review separately from AI processing",
                                    "Receive company messages and interview invitations from your dashboard",
                                ]}
                                buttonText="For Talents"
                                href="#for-talents"
                            />
                        </div>

                        <div
                            id="audience-panel-1"
                            role="tabpanel"
                            aria-labelledby="audience-tab-1"
                            aria-hidden={!flipped}
                            inert={!flipped}
                            className={`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-100" : "opacity-0 pointer-events-none"
                            }`}
                        >
                            <TandC
                                label="FOR COMPANIES"
                                title="Hire from people who already proved it"
                                description="Turn role requirements into practical labs and review the work candidates submit. Inspect code, explanations, and available evidence, then decide who to contact or invite."
                                features={[
                                    "Create your company profile and manage opportunities with your team",
                                    "Generate an editable AI lab draft, refine the requirements and rubric, and approve a version",
                                    "Publish approved labs with a deadline once your company is verified",
                                    "Review submitted code, candidate explanations, and available build or run evidence",
                                    "Read advisory AI reports alongside the evidence; your team makes the hiring decisions",
                                    "Follow the latest submission while keeping earlier versions available for review",
                                    "Start candidate conversations and send formal interview invitations as separate actions",
                                ]}
                                buttonText="For Companies"
                                href="#for-companies"
                            />
                        </div>
                    </div>
                </motion.div>
            </div>
        </motion.section>
    );
};

export default Features;
