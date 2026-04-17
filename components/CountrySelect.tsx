"use client";

import countries from "@/data/countries.json";

interface CountrySelectProps {
  name?: string;
  id?: string;
  required?: boolean;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
}

export default function CountrySelect({ name = "country", id = "country", required = false, className, value, onChange }: CountrySelectProps) {
  const isControlled = value !== undefined;
  return (
    <select
      name={name}
      id={id}
      required={required}
      className={className}
      {...(isControlled ? { value } : { defaultValue: "" })}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
    >
      <option value="">Select</option>
      {countries.map((c) => (
        <option key={c.id} value={c.name}>{c.name}</option>
      ))}
    </select>
  );
}
