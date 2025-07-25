import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MapPin, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddressSuggestion {
  properties: {
    label: string;
    country: string;
    county?: string;
    locality?: string;
    region?: string;
  };
  geometry: {
    coordinates: [number, number]; // [longitude, latitude]
  };
}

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
  onCoordinatesChange,
  required = false,
  className,
}: AddressInputProps) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isValidated, setIsValidated] = useState(false);
  const [selectedCoordinates, setSelectedCoordinates] = useState<[number, number] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Debounced search for address suggestions
  useEffect(() => {
    if (!value || value.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsValidated(false);
      setSelectedCoordinates(null);
      onCoordinatesChange?.(null);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/geocode/search?q=${encodeURIComponent(value)}`);
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data.features || []);
          setShowSuggestions(true);
        }
      } catch (error) {
        console.error("Error fetching address suggestions:", error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [value, onCoordinatesChange]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSuggestionClick = (suggestion: AddressSuggestion) => {
    const address = suggestion.properties.label;
    onChange(address);
    setSelectedCoordinates(suggestion.geometry.coordinates);
    onCoordinatesChange?.(suggestion.geometry.coordinates);
    setIsValidated(true);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setIsValidated(false);
    setSelectedCoordinates(null);
  };

  return (
    <div className={cn("space-y-2 relative", className)}>
      <Label className="flex items-center gap-2">
        <MapPin className="h-4 w-4" />
        {label} {required && "*"}
      </Label>
      <div className="relative">
        <Input
          ref={inputRef}
          placeholder={placeholder}
          value={value}
          onChange={handleInputChange}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          required={required}
          className={cn(
            "pr-10",
            isValidated && "border-green-500 bg-green-50 dark:bg-green-950/20",
            !isValidated && value.length > 0 && "border-orange-400"
          )}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : isValidated ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : null}
        </div>
      </div>

      {/* Address Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <Card
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 max-h-60 overflow-y-auto border shadow-lg bg-background"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input blur which causes double-click
                handleSuggestionClick(suggestion);
              }}
              className="w-full text-left p-3 hover:bg-muted border-b last:border-b-0 transition-colors"
            >
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {suggestion.properties.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      suggestion.properties.locality,
                      suggestion.properties.region,
                      suggestion.properties.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </Card>
      )}

      {/* Validation status */}
      {value.length > 0 && !isLoading && (
        <p className={cn(
          "text-xs",
          isValidated ? "text-green-600" : "text-orange-600"
        )}>
          {isValidated 
            ? "✓ Address validated" 
            : "Type to search for addresses"
          }
        </p>
      )}
    </div>
  );
}