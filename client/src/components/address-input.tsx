import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddressInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onCoordinatesChange?: (coordinates: [number, number] | null) => void;
  required?: boolean;
  className?: string;
}

export default function AddressInput({
  label,
  placeholder,
  value,
  onChange,
  required = false,
  className,
}: AddressInputProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Label className="flex items-center gap-2">
        <MapPin className="h-4 w-4" />
        {label} {required && "*"}
      </Label>
      <Input
        placeholder={placeholder}
        value={value}
        onChange={handleInputChange}
        required={required}
        data-testid={`input-${label.toLowerCase().replace(/\s+/g, '-')}`}
      />
    </div>
  );
}
