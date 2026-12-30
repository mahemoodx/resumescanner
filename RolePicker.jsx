import React, { useRef } from "react";
import { categories, profiles } from "./roles.mjs";
import { PencilLine, GraduationCap } from "lucide-react";
export default function RolePicker({ id, choose, profile, update }) {
  const modal = useRef();
  const custom = id === "Other role";
  return (
    <div className="picker">
      <select
        aria-label="Select job role"
        value={id}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">Select a job role</option>
        {Object.entries(categories).map(([field, list]) => (
          <optgroup label={field} key={field}>
            {list.map(([title]) => (
              <option key={title}>{title}</option>
            ))}
          </optgroup>
        ))}
        <option>Other role</option>
      </select>
      {!id ? (
        <div className="emptyRole">
          <GraduationCap />
          <h3>No job posting? Start here.</h3>
          <p>
            Pick one of {profiles.length} entry-level roles to see a sample
            description and skills.
          </p>
          <div>
            {[
              "Data Analyst",
              "Frontend Developer",
              "Python Developer",
              "Generative AI Engineer",
            ].map((t) => (
              <button key={t} onClick={() => choose(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="profile">
          <div className="summary">
            <b>
              {custom
                ? profile.title || "Custom role"
                : "Entry-level role description"}
            </b>
            <button onClick={() => modal.current.showModal()}>
              <PencilLine />
              Edit profile
            </button>
          </div>
          <p>
            {profile.description ||
              "Enter a title and the skills you want to compare."}
          </p>
          <h3>Skills used for scoring</h3>
          <div className="tags">
            {profile.skills
              .split(/[,;\n]/)
              .filter((s) => s.trim())
              .map((s, i) => (
                <span key={i}>{s.trim()}</span>
              ))}
          </div>
          <small>
            General practice profile. Adjust the skills for your target role.
          </small>
        </div>
      )}
      <dialog ref={modal} className="roleDialog">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            update(Object.fromEntries(d));
            modal.current.close();
          }}
          key={id + JSON.stringify(profile)}
        >
          <h2>Edit role profile</h2>
          <label>
            Job title
            <input
              name="title"
              required
              maxLength="75"
              defaultValue={profile.title}
              readOnly={!custom}
            />
          </label>
          <label>
            Role description
            <textarea
              name="description"
              maxLength="1200"
              defaultValue={profile.description}
              placeholder="What does this role involve?"
            />
          </label>
          <label>
            Skills to compare, separated by commas
            <textarea
              name="skills"
              required
              maxLength="500"
              defaultValue={profile.skills}
              placeholder="Excel, SQL, Power BI"
            />
          </label>
          <div className="row">
            <button
              type="button"
              onClick={() => {
                modal.current.querySelector("form").reset();
                modal.current.close();
              }}
            >
              Cancel
            </button>
            <button type="submit">Save profile</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
