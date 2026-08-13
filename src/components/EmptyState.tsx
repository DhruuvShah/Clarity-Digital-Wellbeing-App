import { motion } from "motion/react";
import { Sparkles } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
}

export function EmptyState({ 
  title = "Welcome to Clarity",
  description = "Use the app for a while and then your data will get generated. Currently no data.",
  icon = <Sparkles className="w-8 h-8 text-google-blue" />
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="bg-surface/50 border border-border rounded-3xl p-10 text-center max-w-md shadow-sm backdrop-blur-sm"
      >
        <div className="w-16 h-16 mx-auto bg-google-blue/10 border border-google-blue/20 rounded-2xl flex items-center justify-center mb-6">
          {icon}
        </div>
        <h2 className="text-xl font-bold text-text-main mb-3 font-display tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-text-muted leading-relaxed font-medium">
          {description}
        </p>
      </motion.div>
    </div>
  );
}
