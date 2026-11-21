import { useState } from "react";
import type { FormEvent } from "react";

import LightLogo from "../../assets/logo_light.png";
import DarkLogo from "../../assets/logo_dark.png";
import Fb from "../../assets/facebook_icon.svg";
import X from "../../assets/twitter_icon.svg";
import Lik from "../../assets/linkedin_icon.svg";
import INSTA from "../../assets/instagram_icon.svg";
import { motion } from "motion/react";

type FooterPropes = {
    setFlipped: (flipped: boolean) => void;
    theme: "light" | "dark";
};

const Footer = ({ theme, setFlipped }: FooterPropes) => {
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState("");

    const handleSubscribe = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (sending) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const email = String(formData.get("email") ?? "").trim();

        if (!email) return;

        setSending(true);
        setStatus("Sending...");

        try {
            const response = await fetch("/discord-webhook", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username: "TalentFit Newsletter",
                    content: `📩 New TalentFit Subscriber\n\nEmail: ${email}`,
                    allowed_mentions: {
                        parse: [],
                    },
                }),
            });

            if (!response.ok) {
                throw new Error(`Discord error: ${response.status}`);
            }

            setStatus("Thank you for subscribing! Stay tuned for updates.");
            form.reset();
        } catch (error) {
            console.error("Newsletter error:", error);
            setStatus("Failed to send. Please try again.");
        } finally {
            setSending(false);
        }
    };
    return (
        <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="bg-slate-50 dark:bg-gray-900 pt-10 sm:pt-10 mt-20 sm:mt-40 px-4
        sm:px-10 lg:px-24 xl:px-40">
            {/* footer top */}
            <div className="flex justify-between lg:items-center max-lg:flex-col gap-10">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    viewport={{ once: true }}
                    className="space-y-5 text-sm text-gray-700
                dark:text-gray-400">
                    <img src={theme === 'dark' ? DarkLogo : LightLogo} className="w-32 sm:w-44" alt="" />
                    <p className="max-w-md">Prepare for interviews, prove your skills
                        through real-world coding challenges, and connect with career opportunities.</p>
                    <ul className='flex gap-8'>
                        <li><a className="hover:text-primary" href="#hero">Home</a></li>
                        <li><a className="hover:text-primary" href="#hero">Services</a></li>
                        <li><a className="hover:text-primary" href="#features" onClick={() => setFlipped(false)}>For Talents</a></li>
                        <li><a className="hover:text-primary" href="#features" onClick={() => setFlipped(true)}>For Companies</a></li>
                    </ul>
                </motion.div>
                <motion.div
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    viewport={{ once: true }}
                    className="text-gray-600 dark:text-gray-400">
                    <h3 className="font-semibold">Stay in the Loop</h3>
                    <p className="text-sm mt-2 mb-6">Get the latest coding challenges, interview tips,
                        and career opportunities delivered to your inbox.</p>

                    <form onSubmit={handleSubscribe} className="flex gap-2 text-sm">
                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            required
                            maxLength={254}
                            className="w-full p-3 text-sm outline-none rounded
               dark:text-gray-200 bg-transparent border
               border-gray-300 dark:border-gray-500"
                        />

                        <button
                            type="submit"
                            disabled={sending}
                            className="bg-primary text-white rounded px-6
               disabled:opacity-50 cursor-pointer"
                        >
                            {sending ? "Sending..." : "Subscribe"}
                        </button>
                    </form>

                    <p role="status" className="mt-2 text-sm">
                        {status}
                    </p>

                </motion.div>
            </div>
            <hr className="border-gray-300 dark:border-gray-600 my-6" />
            {/* footer bottom */}
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                viewport={{ once: true }}
                className="pb-6 text-sm text-gray-500 flex
            justify-center sm:justify-between gap-4 flex-wrap">
                <p>Copyright © 2026 TalentFit. All rights reserved.</p>
                <div className="flex items-center justify-between gap-4">
                    <img src={Lik} alt="" />
                    <img src={X} alt="" />
                    <img src={Fb} alt="" />
                    <img src={INSTA} alt="" />
                </div>
            </motion.div>
        </motion.div>
    )
};

export default Footer;