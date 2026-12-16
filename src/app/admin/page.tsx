"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, BadgeCheck, Pencil, LogOut } from "lucide-react";

export default function SupportAdminPage() {
  const [firstName, setFirstName] = useState("Suresh");
  const [lastName, setLastName] = useState("Varma");
  const [dob, setDob] = useState("03/09/1996");
  const [phone, setPhone] = useState("+91 992 325 7593");
  const [email, setEmail] = useState("sureshvarma@gmail.com");
  const [password, setPassword] = useState("XXXXXXXXXX");
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [loggedOutMsg, setLoggedOutMsg] = useState(false);

  return (
    <div className="min-h-screen bg-[#F2F2F2] p-6 lg:p-10">
      <div className="page-enter-cards mx-auto max-w-[1244px] space-y-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb">
          <ol className="inline-flex items-center gap-2 px-1 text-[13px]">
            <li>
              <Link
                href="/"
                className="font-medium text-[#5C7488] transition-colors hover:text-[#2780C4]"
              >
                Dashboard
              </Link>
            </li>
            <li aria-hidden="true" className="text-[#8A9AAB]">
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </li>
            <li
              aria-current="page"
              className="font-semibold text-[#0F2A3F]"
            >
              Profile &amp; Settings
            </li>
          </ol>
        </nav>

        {/* Main White Container */}
        <div className="space-y-6 rounded-[36px] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:p-10">
          {/* Profile Banner Card */}
          <div className="overflow-hidden rounded-[24px] border border-[#EAEEF3] bg-white">
            {/* Green Farmland Banner */}
            <div className="h-44 w-full bg-gradient-to-r from-[#3f6212] via-[#4d7c0f] to-[#65a30d] relative">
              <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-4 px-8 pb-6 pt-4">
              <div className="flex items-center gap-6">
                <div className="-mt-20 flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#f59e0b] to-[#d97706] text-[36px] font-bold text-white shadow-md">
                  TY
                </div>
                <div>
                  <h1 className="text-[22px] font-semibold text-black">
                    Tilak Yadav
                  </h1>
                  <p className="text-[14px] text-[#5C7488]">Support</p>
                </div>
              </div>

              <div
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3FB] text-[#2780C4]"
                title="Verified Support Admin"
              >
                <BadgeCheck className="h-8 w-8" strokeWidth={1.75} />
              </div>
            </div>
          </div>

          {/* Personal Details Card */}
          <section className="rounded-[24px] border border-[#EAEEF3] bg-white p-6 sm:p-8">
            <h2 className="text-[22px] font-semibold text-black">
              Personal details
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  First name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white px-3.5 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  Last name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white px-3.5 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  Date Of Birth
                </label>
                <input
                  type="text"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white px-3.5 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  Phone number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white px-3.5 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white px-3.5 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-medium text-black">
                  Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E1E5EF] bg-white pl-3.5 pr-10 text-[14px] text-[#0F2A3F] focus:border-[#2780C4] focus:outline-none"
                  />
                  <Pencil className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#333333]" />
                </div>
              </div>
            </div>
          </section>

          {/* Alerts Card */}
          <section className="rounded-[24px] border border-[#EAEEF3] bg-white p-6 sm:p-8">
            <h2 className="text-[22px] font-semibold text-black">Alerts</h2>

            <div className="mt-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[15px] font-medium text-black">
                  Notifications
                </p>
                <p className="text-[13px] text-[#5C7488]">
                  Receive updates via Notifications
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={notificationsOn}
                onClick={() => setNotificationsOn((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  notificationsOn ? "bg-[#2F8F5C]" : "bg-[#C6C7BD]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notificationsOn ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Logout Card */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#EAEEF3] bg-white p-6 sm:p-8">
            <span className="text-[18px] font-medium text-black">
              Want to logout?
            </span>

            <button
              type="button"
              onClick={() => setLoggedOutMsg(true)}
              className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#F92222]/[0.08] px-5 text-[14px] font-medium text-[#D14B4B] transition-colors hover:bg-[#F92222]/[0.15] cursor-pointer"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              <span>{loggedOutMsg ? "Session Ended" : "Logout"}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
