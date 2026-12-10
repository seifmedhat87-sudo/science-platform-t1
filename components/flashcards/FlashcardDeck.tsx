"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export function FlashcardDeck({ cards }: { cards: Flashcard[] }) {
  const [index, setIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const [known, setKnown] = React.useState<Set<string>>(new Set());

  const card = cards[index];
  const progress = cards.length === 0 ? 0 : (known.size / cards.length) * 100;

  const move = (direction: 1 | -1) => {
    setFlipped(false);
    setIndex((value) => Math.min(cards.length - 1, Math.max(0, value + direction)));
  };

  const markKnown = () => {
    setKnown((current) => new Set(current).add(card.id));
    if (index < cards.length - 1) move(1);
  };

  if (!card) {
    return <p className="text-sm text-muted-foreground">لا توجد بطاقات.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="num">
          {index + 1} / {cards.length}
        </span>
        <span className="num">أتقنت {known.size}</span>
      </div>
      <Progress value={progress} />

      <div className="[perspective:1200px]">
        <motion.button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          className="relative block h-56 w-full text-start"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45 }}
          style={{ transformStyle: "preserve-3d" }}
          aria-label={flipped ? "إظهار السؤال" : "إظهار الإجابة"}
        >
          <Card className={cn("absolute inset-0 [backface-visibility:hidden]")}>
            <CardContent className="flex h-full flex-col justify-between p-5">
              <Badge variant="secondary" className="w-fit">
                سؤال
              </Badge>
              <p className="text-lg font-bold leading-relaxed">{card.front}</p>
              <p className="text-[11px] text-muted-foreground">اضغط لرؤية الإجابة</p>
            </CardContent>
          </Card>
          <Card
            className="absolute inset-0 bg-primary text-primary-foreground [backface-visibility:hidden]"
            style={{ transform: "rotateY(180deg)" }}
          >
            <CardContent className="flex h-full flex-col justify-between p-5">
              <Badge className="w-fit bg-primary-foreground/20 text-primary-foreground">إجابة</Badge>
              <p className="text-lg font-bold leading-relaxed">{card.back}</p>
              <p className="text-[11px] text-primary-foreground/70">اضغط للعودة للسؤال</p>
            </CardContent>
          </Card>
        </motion.button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={() => move(-1)} disabled={index === 0}>
          <ArrowRight className="size-4" />
          السابق
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setFlipped((value) => !value)}>
            <RotateCcw className="size-4" />
            اقلب
          </Button>
          <Button size="sm" onClick={markKnown}>
            <Sparkles className="size-4" />
            أتقنتها
          </Button>
          <Button variant="outline" size="sm" onClick={() => move(1)} disabled={index === cards.length - 1}>
            التالي
            <ArrowLeft className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default FlashcardDeck;
