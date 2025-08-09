import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign } from "lucide-react";

interface PaymentFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function PaymentField({ value, onChange, disabled }: PaymentFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let inputValue = e.target.value;
    
    // Remove any non-digit/non-decimal characters except for $ at the beginning
    inputValue = inputValue.replace(/[^$\d.]/g, '');
    
    // Ensure only one decimal point
    const parts = inputValue.split('.');
    if (parts.length > 2) {
      inputValue = parts[0] + '.' + parts.slice(1).join('');
    }
    
    // Limit to 2 decimal places
    if (parts[1] && parts[1].length > 2) {
      inputValue = parts[0] + '.' + parts[1].substring(0, 2);
    }
    
    // Add $ at the beginning if not present and there's a value
    if (inputValue && !inputValue.startsWith('$')) {
      inputValue = '$' + inputValue;
    }
    
    onChange(inputValue);
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="payment-amount" className="text-sm font-medium">
        Payment Amount
      </Label>
      <div className="relative">
        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id="payment-amount"
          placeholder="$15.00"
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className="pl-10"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        How much will you pay for this ride?
      </p>
    </div>
  );
}