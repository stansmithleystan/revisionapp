import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, LN } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={LN}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
