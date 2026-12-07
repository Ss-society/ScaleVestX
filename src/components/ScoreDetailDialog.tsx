import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "./ui/dialog";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";

type Parameter = {
  name: string;
  value: number;
  status: "good" | "medium" | "poor";
  explanation: string;
};

type ScoreDetailData = {
  title: string;
  score: number;
  description: string;
  parameters: Parameter[];
  recommendation: string;
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  scoreData: ScoreDetailData | null;
}

export function ScoreDetailDialog({ isOpen, onClose, scoreData }: Props) {
  if (!scoreData) return null;

  const getIcon = (status: string) => {
    if (status === "good") return <CheckCircle className="h-4 w-4 text-green-400" />;
    if (status === "medium") return <AlertTriangle className="h-4 w-4 text-yellow-400" />;
    return <XCircle className="h-4 w-4 text-red-400" />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-[#1e293b] border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-xl text-white">
            {scoreData.title}
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            {scoreData.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overall Score */}
          <div className="text-center">
            <div className="text-4xl text-white mb-2">
              {scoreData.score}
            </div>
            <Progress value={scoreData.score} />
          </div>

          {/* Parameters */}
          <div className="space-y-3">
            {scoreData.parameters.map((p, i) => (
              <div
                key={i}
                className="p-3 rounded-lg bg-[#0f172a] border border-gray-700"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-white text-sm">
                    {getIcon(p.status)}
                    {p.name}
                  </div>
                  <Badge className="bg-gray-700 text-white">
                    {p.value}
                  </Badge>
                </div>
                <p className="text-xs text-gray-400">
                  {p.explanation}
                </p>
              </div>
            ))}
          </div>

          {/* Recommendation */}
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <p className="text-sm text-green-300">
              {scoreData.recommendation}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
